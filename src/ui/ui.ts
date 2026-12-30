import './ui.css';
import { Box3, type Camera, type Object3D, Vector3 } from 'three';
import { Bewegung, K, klemm, wuerfel } from '../kern/bewegung';
import type { Klang, Ton } from '../ton/ton';
import { PALETTEN } from '../kern/farben';
import type { Welt } from '../kern/szene';
import { blatt, el, saatAus, setzen, umriss, werkstoffe } from './papier';
import { kringel, lautsprecher, maus, pfeil, taste } from './zeichen';
import { kapitelTafel, type KapitelOptionen } from './kapitel';
import { bonDrucken, dokumentZeigen, type DokumentAngaben } from './stuecke';

export interface SprechZiel { objekt: Object3D; kamera: Camera; /** Meter über dem Ursprung; ohne Angabe: Knoten „kopf“ oder 1,75 m */ versatzY?: number }
export interface BonPosten { text: string; wert: string }
export interface Sperre { weiter(): void; taste?(code: string, e: KeyboardEvent): boolean; /** eigene Knöpfe (Tab, Enter) bleiben bedienbar */ knoepfe?: boolean }
interface Rede { ziel?: SprechZiel; folgen(dt: number): void }
const R = 46; // Rand um den Sprechstreifen für den Zipfel

export class Ui {
  /** läuft in Spielzeit der UI, steht bei `angehalten` still */
  readonly bew = new Bewegung();
  ton: Ton | null = null;
  /** Menü und Akte setzen das: Reden, Zeit und Klickfang ruhen */
  angehalten = false;
  private welt: Welt | null = null;
  private sperren: Sperre[] = [];
  private reden = new Set<Rede>();
  /** Nebenbei Gesagtes je Sprecher: Der nächste Satz derselben Person zieht den vorigen Streifen weg */
  private nebenbei = new Map<string, () => void>();
  private ansage = el('div', 'nur-vorlesen');
  private notiz: { wurzel: HTMLElement; ziel?: SprechZiel; bogen: SVGSVGElement; text: HTMLElement; alt: string } | null = null;
  private ring: SVGSVGElement;
  private tonAn = false;
  private ausgabe = 0;

  constructor(readonly wurzel: HTMLElement) {
    werkstoffe();
    this.ansage.setAttribute('aria-live', 'polite'); this.ansage.setAttribute('role', 'log'); wurzel.append(this.ansage);
    this.ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.ring.classList.add('kringel'); this.ring.setAttribute('aria-hidden', 'true'); this.ring.innerHTML = '<path pathLength="1"/>'; wurzel.append(this.ring);
    addEventListener('pointerdown', (e) => {
      const s = this.sperren.at(-1); if (this.angehalten || !s) return;
      if (s.knoepfe && (e.target as Element).closest?.('#ui button, #ui a')) return;
      if ((e.target as Element).closest?.('#ui a')) return;
      this.tonWecken(); e.stopPropagation(); e.preventDefault(); if (!s.knoepfe) s.weiter();
    }, true);
    addEventListener('keydown', (e) => {
      const s = this.sperren.at(-1); if (this.angehalten || !s || e.code === 'Escape' || e.metaKey || e.ctrlKey) return;
      this.tonWecken(); e.stopPropagation(); if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
      if (s.taste?.(e.code, e)) { e.preventDefault(); return; }
      if (!s.knoepfe && ['Space', 'Enter', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); s.weiter(); }
    }, true);
    this.lesegroesse();
    // Schriften vorab wecken, sonst misst der erste Zettel in der Ersatzschrift
    for (const f of ['20px Caprasimo', '20px "Jost Variable"', '400 20px "Courier Prime"', '700 20px "Courier Prime"', '20px "Playwrite DE Grund"']) void document.fonts.load(f);
  }
  private tonWecken() { if (!this.tonAn) { this.tonAn = true; this.ton?.start(); } }

  // ---- Anschluss -------------------------------------------------------
  setTon(ton: Ton) { this.ton = ton; }
  /** Ton, Einstellungen (Textgröße, weniger Bewegung). Titel und Menue rufen das selbst auf. */
  verbinde(welt: Welt) { this.welt = welt; this.ton = welt.ton; this.lesegroesse(); }
  get ruhig() { return this.welt ? this.welt.wenigerBewegung : matchMedia('(prefers-reduced-motion: reduce)').matches; }
  lesegroesse() { document.documentElement.style.setProperty('--tg', String(this.welt?.stand.d.einstellungen.textgroesse ?? 1)); this.wurzel.classList.toggle('ruhig', this.ruhig); }
  klang(k: Klang, laut = 1) { this.ton?.spiel(k, { laut }); }
  sperre(s: Sperre): () => void { this.sperren.push(s); return () => { this.sperren = this.sperren.filter((x) => x !== s); }; }
  /** wartet auf Klick, Leertaste oder Enter */
  /** Schriften abwarten; kam währenddessen ein Abbruch (leeren), geht es nicht weiter */
  async schriften(): Promise<void> { const n = this.ausgabe; await Promise.race([Promise.all([document.fonts.status === 'loading' ? document.fonts.ready : null, document.fonts.load('100px Caprasimo')]), new Promise((ok) => setTimeout(ok, 1500))]); if (n !== this.ausgabe) await new Promise(() => {}); }
  bisWeiter(): Promise<void> { return new Promise((ok) => { const frei = this.sperre({ weiter: () => { frei(); ok(); } }); }); }
  /** Menü, Akte: legt ein Blatt über alles. Spieluhr der UI steht, Spieleingabe ist gesperrt, der Rest nicht fokussierbar. Rückgabe = aufheben */
  vorn(schicht: HTMLElement): () => void {
    const vorher = this.angehalten, gesperrt = this.welt?.eingabe.gesperrt ?? false; const fokus = document.activeElement as HTMLElement | null;
    const stumm = [...this.wurzel.children].filter((k) => k !== schicht && k !== this.ansage && k !== this.ring && !k.hasAttribute('inert')); stumm.forEach((k) => k.setAttribute('inert', ''));
    this.angehalten = true; if (this.welt) this.welt.eingabe.gesperrt = true;
    return () => { this.angehalten = vorher; if (this.welt) this.welt.eingabe.gesperrt = gesperrt; stumm.forEach((k) => k.removeAttribute('inert')); if (fokus?.isConnected && fokus !== document.body) fokus.focus({ preventScroll: true }); };
  }
  vorlesen(t: string) { const p = el('p', '', t); this.ansage.append(p); while (this.ansage.childElementCount > 6) this.ansage.firstElementChild!.remove(); }
  /** alles Papier vom Bild nehmen (Abbruch, zurück zum Titel). Offene Promises bleiben offen. */
  leeren() { this.ausgabe++; this.wurzel.classList.remove('erzaehlung'); this.bew.leeren(); this.sperren = []; this.reden.clear(); this.nebenbei.clear(); this.notiz = null; for (const k of [...this.wurzel.children]) if (k !== this.ansage && k !== this.ring && !k.classList.contains('bleibt')) k.remove(); }

  // ---- Sprechen --------------------------------------------------------
  /** Papierstreifen am Kopf der Figur; ohne Ziel Erzählstreifen unten. dauer: spricht nebenbei und verschwindet von selbst */
  async sprich(wer: string, text: string, ziel?: SprechZiel, o: { dauer?: number; stimme?: string } = {}): Promise<void> {
    if (document.fonts.status === 'loading') await this.schriften();
    text = setzen(text); this.vorlesen(wer ? `${wer}: ${text}` : text);
    const saat = saatAus(wer + text), z = wuerfel(saat);
    const streifen = el('div', 'schicht rede ' + (ziel ? 'am-kopf' : 'erzaehlt')); streifen.setAttribute('aria-hidden', 'true');
    const schatten = el('i', 'b-schatten'), kontur = el('i', 'b-kontur'), papier = el('i', 'b-papier'), satz = el('p', 'rede-satz');
    if (wer) streifen.classList.add('mit-name');
    streifen.append(schatten, kontur, papier, satz);
    if (wer) { const n = el('span', 'rede-name', wer); n.style.clipPath = umriss({ b: 90, h: 24, saat }); streifen.append(n); }
    const worte = text.split(' ').map((w) => el('span', 'wort', w)); worte.forEach((w, i) => { if (i) satz.append(' '); satz.append(w); });
    const pf = el('i', 'weiter-zeichen'); if (o.dauer === undefined) satz.append(pf);
    this.wurzel.append(streifen); if (!ziel) this.wurzel.classList.add('erzaehlung');
    // Papier so schmal schneiden wie die längste Zeile
    const zeilen = document.createRange(); zeilen.selectNodeContents(satz); const kasten = getComputedStyle(streifen); const innen = Math.max(...[...zeilen.getClientRects()].map((r) => r.right)) - satz.getBoundingClientRect().left;
    streifen.style.width = `${Math.ceil(innen + parseFloat(kasten.paddingLeft) + parseFloat(kasten.paddingRight)) + 3}px`;
    const b = Math.ceil(streifen.offsetWidth), h = Math.ceil(streifen.offsetHeight);
    const dreh = ziel ? (z() - 0.5) * 2.2 : 0; let x = 0, y = 0, da = false, seite: 'unten' | 'links' | 'rechts' = 'unten', form = '';
    const v = new Vector3(); let mass: { oben: number; halb: number } | null = null; let auf = 0, weg = 0; const fort = z() > 0.5 ? 1 : -1;

    const rede: Rede = { ziel, folgen: (dt) => {
      if (!ziel) { streifen.style.transform = `translateY(${((1 - auf + weg) * (h + 40)).toFixed(1)}px)`; return; }
      const W = innerWidth, H = innerHeight, rand = 18;
      const kopf = ziel.versatzY === undefined ? ziel.objekt.getObjectByName('kopf') : undefined;
      // Kopf einmal ausmessen: Die Rede darf nie über einem Gesicht liegen, auch nicht in der Nahaufnahme
      if (kopf && !mass) { const k = new Box3().setFromObject(kopf), m = kopf.getWorldPosition(new Vector3()); mass = k.isEmpty() ? { oben: 0.4, halb: 0.2 } : { oben: klemm(k.max.y - m.y, 0.2, 0.62), halb: klemm((k.max.y - k.min.y) * 0.5, 0.14, 0.32) }; }
      (kopf ?? ziel.objekt).getWorldPosition(v); const mitteY = v.y + (mass ? mass.oben - mass.halb : 0); v.y += ziel.versatzY ?? (mass ? mass.oben : 1.75);
      ziel.kamera.updateMatrixWorld(); const mitte = new Vector3(v.x, mitteY, v.z).project(ziel.kamera); v.project(ziel.kamera);
      const hinten = v.z > 1; const kx = klemm((hinten ? -v.x : v.x) * 0.5 + 0.5, 0.03, 0.97) * W, scheitel = klemm(hinten ? 0.9 : -v.y * 0.5 + 0.5, 0.04, 0.96) * H, stirn = klemm(-mitte.y * 0.5 + 0.5, 0.04, 0.96) * H;
      const breit = mass && !hinten ? klemm(Math.abs(stirn - (-v.y * 0.5 + 0.5) * H) * 1.05, 30, W * 0.2) : 52;
      const platzOben = scheitel - h - 34 - rand - 14; if (!da) seite = platzOben > 0 ? 'unten' : kx < W / 2 ? 'links' : 'rechts'; else if (seite === 'unten' && platzOben < -14) seite = kx < W / 2 ? 'links' : 'rechts'; else if (seite !== 'unten' && platzOben > 40) seite = 'unten';
      const ky = seite === 'unten' ? scheitel : stirn;
      let zx: number, zy: number;
      if (seite === 'unten') { zx = kx - b * (kx > W * 0.6 ? 0.72 : 0.28); zy = ky - h - 30; } else { zx = seite === 'links' ? kx + breit + 30 : kx - breit - 30 - b; zy = ky - h * 0.4; if (seite === 'links' && zx + b > W - rand && kx - breit - 30 - b > rand) zx = kx - breit - 30 - b; else if (seite === 'rechts' && zx < rand && kx + breit + 30 + b < W - rand) zx = kx + breit + 30; }
      zx = klemm(zx, rand, W - b - rand); zy = klemm(zy, rand + 14, H - h - rand);
      const f = da ? 1 - Math.exp(-dt * 9) : 1; x += (zx - x) * f; y += (zy - y) * f; da = true;
      // Zipfel zeigt zum Kopf, höchstens 40 px lang
      const lx = kx - x, ly = ky - y; const neu = sprechForm(b, h, seite, lx, ly, saat);
      if (neu !== form) { form = neu; papier.style.clipPath = kontur.style.clipPath = schatten.style.clipPath = neu; }
      const ox = klemm(lx, 0, b), oy = seite === 'unten' ? h + 20 : klemm(ly, 0, h);
      streifen.style.transformOrigin = `${ox.toFixed(0)}px ${oy.toFixed(0)}px`;
      const ruhig = this.ruhig; const s = ruhig ? 1 : 0.2 + 0.8 * auf;
      streifen.style.transform = `translate(${(x + (ruhig ? 0 : weg * fort * 90)).toFixed(1)}px,${(y - (ruhig ? 0 : weg * (y + h + 60))).toFixed(1)}px) rotate(${(dreh + (ruhig ? 0 : (1 - auf) * 14 * fort + weg * 16 * fort)).toFixed(2)}deg) scale(${s.toFixed(3)},${(ruhig ? 1 : auf).toFixed(3)})`;
      if (ruhig) streifen.style.visibility = weg > 0 ? 'hidden' : '';
    } };
    if (!ziel) { const g = { b, h, saat, oben: 'riss', rechts: 'riss' } as const; papier.style.clipPath = umriss({ ...g, tief: 15 }); const lippe = el('i', 'b-lippe'); kontur.replaceWith(lippe); lippe.style.clipPath = schatten.style.clipPath = umriss({ ...g, tief: 8 }); }
    this.reden.add(rede); rede.folgen(0); this.klang('papier', 0.35);
    void this.bew.tween(this.ruhig ? 0.01 : 0.3, (t) => { auf = t; }, ziel ? K.federnd : K.raus);

    // Setzen, Wort für Wort
    let n = 0, warte = 0.16, fertig = false; const stimme = o.stimme ?? wer;
    const drucke = () => { const w = worte[n++]; w.classList.add('da'); if (stimme) this.ton?.silbe(stimme); return 0.05 + w.textContent!.length * 0.019 + (/[.!?…]“?$/.test(w.textContent!) ? 0.26 : /[,:;–]$/.test(w.textContent!) ? 0.12 : 0); };
    const setzer = { ziel: undefined, folgen: (dt: number) => { if (fertig) return; warte -= dt; while (warte <= 0 && n < worte.length) warte += drucke(); if (n >= worte.length) { fertig = true; streifen.classList.add('fertig'); } } } as Rede;
    this.reden.add(setzer);
    if (o.dauer !== undefined) { let los = () => {}; const abgeloest = new Promise<void>((ok) => { los = ok; }); this.nebenbei.get(wer)?.(); this.nebenbei.set(wer, los); await Promise.race([this.bew.warte(o.dauer), abgeloest]); if (this.nebenbei.get(wer) === los) this.nebenbei.delete(wer); }
    else await new Promise<void>((ok) => { const frei = this.sperre({ weiter: () => { if (!fertig) { worte.forEach((w) => w.classList.add('da')); n = worte.length; fertig = true; streifen.classList.add('fertig'); } else { frei(); ok(); } } }); });
    this.reden.delete(setzer); this.klang('papier', 0.25);
    // Der Streifen wird weggezogen; das Spiel läuft schon weiter
    void this.bew.tween(this.ruhig ? 0.01 : 0.26, (t) => { weg = t; }, K.rein).then(() => { this.reden.delete(rede); streifen.remove(); if (!this.wurzel.querySelector('.erzaehlt')) this.wurzel.classList.remove('erzaehlung'); });
  }

  // ---- Wählen ----------------------------------------------------------
  /** Zwei bis drei Abrisszettel; liefert den Index */
  async waehle(optionen: string[]): Promise<number> {
    const block = el('div', 'schicht wahl'); block.setAttribute('role', 'group'); block.setAttribute('aria-label', 'Antwort wählen');
    const stamm = blatt('wahl-stamm', { rechts: 'glatt', links: 'perforation', h: optionen.length * 72, saat: 5 }); stamm.wurzel.setAttribute('aria-hidden', 'true');
    const liste = el('div', 'wahl-liste'); let gewaehlt = -1, offen = 0;
    const knoepfe = optionen.map((t, i) => {
      const s = saatAus(t); const k = blatt('wahl-zettel', { rechts: 'perforation', b: 380, h: 64, saat: s }, 'button');
      k.inhalt.append(el('span', 'wahl-ziffer', String(i + 1)), el('span', 'wahl-text', setzen(t))); k.wurzel.setAttribute('aria-keyshortcuts', String(i + 1)); liste.append(k.wurzel); return k.wurzel as HTMLButtonElement;
    });
    block.append(liste, stamm.wurzel); this.wurzel.append(block); this.klang('papier', 0.6);
    const schieb = (t: number) => { block.style.transform = `translateX(${((1 - t) * 108).toFixed(1)}%)`; };
    void this.bew.tween(this.ruhig ? 0.01 : 0.42, schieb, K.raus).then(() => { offen = 1; });
    await new Promise<void>((ok) => {
      const nimm = (i: number) => { if (!offen || gewaehlt >= 0 || !knoepfe[i]) return; gewaehlt = i; frei(); ok(); };
      knoepfe.forEach((k, i) => k.addEventListener('click', () => nimm(i)));
      const frei = this.sperre({ knoepfe: true, weiter() {}, taste: (c) => {
        const m = /^(?:Digit|Numpad)([1-9])$/.exec(c); if (m) { nimm(+m[1] - 1); return true; }
        if (c === 'ArrowDown' || c === 'ArrowUp') { const j = knoepfe.indexOf(document.activeElement as HTMLButtonElement); knoepfe[j < 0 ? 0 : (j + (c === 'ArrowDown' ? 1 : -1) + knoepfe.length) % knoepfe.length].focus(); return true; }
        return false;
      } });
    });
    this.klang('reissen'); const k = knoepfe[gewaehlt]; (document.activeElement as HTMLElement | null)?.blur?.(); block.classList.add('gerissen'); k.classList.add('genommen');
    this.vorlesen(optionen[gewaehlt]);
    if (!this.ruhig) await this.bew.tween(0.34, (t) => { k.style.transform = `translate(${-190 * t}px,${-46 * Math.sin(t * 2.6)}px) rotate(${-9 * t}deg)`; }, K.raus);
    else await this.bew.warte(0.25);
    void this.bew.tween(this.ruhig ? 0.01 : 0.3, (t) => { schieb(1 - t); k.style.translate = `${-t * 40}px ${t * 700}px`; }, K.rein).then(() => block.remove());
    return gewaehlt;
  }

  // ---- Hinweis ---------------------------------------------------------
  /**
   * Bedienhinweis in Kreide am Bildrand, bleibt bis null. Zeichen im Text: [klick] [ziehen] [maus] und Tasten [Leertaste] [Esc] [1] …
   * Mit `ziel` zeichnet er einen Pfeil dorthin.
   */
  hinweis(text: string | null, o: { ziel?: SprechZiel } = {}) {
    if (this.notiz && text !== this.notiz.alt) { const w = this.notiz.wurzel; this.notiz = null; w.classList.add('weg'); void this.bew.warte(0.35).then(() => w.remove()); }
    if (text === null || this.notiz) return;
    const w = el('div', 'schicht notiz'); w.setAttribute('role', 'status');
    const bogen = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); bogen.classList.add('notiz-bogen'); bogen.setAttribute('aria-hidden', 'true');
    const rand = blatt('notiz-rand', { b: 560, h: 60, saat: saatAus(text), oben: 'riss', rechts: 'riss', unten: 'glatt', links: 'glatt', tief: 8 }), t = el('p', 'notiz-text'); rand.inhalt.append(t); let quelle = setzen(text);
    if (!/\[(klick|ziehen|maus)\]/.test(quelle)) quelle = (/zieh|zeichne|schieb/i.test(quelle) ? '[ziehen] ' : /klick|drück|tipp/i.test(quelle) ? '[klick] ' : '') + quelle;
    for (const s of quelle.split(/(\[[^\]]+\])/)) { const m = /^\[(.+)\]$/.exec(s); if (!m) { if (s) t.append(s); continue; }
      const h = el('span', 'zeichen-huelle'); h.innerHTML = ['klick', 'ziehen', 'maus'].includes(m[1]) ? maus(m[1] as 'klick') : taste(m[1]); if (!['klick', 'ziehen', 'maus'].includes(m[1])) h.append(el('span', 'nur-vorlesen', 'Taste ' + m[1])); t.append(h); }
    w.append(rand.wurzel, bogen); this.wurzel.append(w); this.notiz = { wurzel: w, ziel: o.ziel, bogen, text: t, alt: text }; this.klang('stift', 0.4); this.bogenZeichnen();
  }
  private bogenZeichnen() {
    const n = this.notiz; if (!n?.ziel) return;
    const v = new Vector3(); n.ziel.objekt.getWorldPosition(v); v.y += n.ziel.versatzY ?? 0; v.project(n.ziel.kamera); if (v.z > 1) { n.bogen.innerHTML = ''; return; }
    const r = n.text.getBoundingClientRect(); const zx = (v.x * 0.5 + 0.5) * innerWidth, zy = (-v.y * 0.5 + 0.5) * innerHeight;
    const oben = zy < r.top; const ax = klemm(zx, r.left + 30, r.right - 30), ay = oben ? r.top - 8 : r.bottom + 8; const l = Math.hypot(zx - ax, zy - ay); if (l < 50) { n.bogen.innerHTML = ''; return; }
    const kurz = (l - 26) / l; const code = pfeil([ax, ay], [ax + (zx - ax) * kurz, ay + (zy - ay) * kurz].map(Math.round) as [number, number]);
    if (n.bogen.dataset.c !== code) { n.bogen.dataset.c = code; n.bogen.innerHTML = code; }
  }

  // ---- Bordlautsprecher ------------------------------------------------
  /** Untertitel; den Klang startet die Szene über ton.durchsage */
  async durchsage(text: string): Promise<void> {
    text = setzen(text); this.vorlesen('Durchsage: ' + text);
    const w = el('div', 'schicht durchsage'); w.setAttribute('aria-hidden', 'true'); const s = el('i', 'b-schatten'), k0 = el('i', 'b-kontur'), p = el('i', 'b-papier'), t = el('p');
    const horn = el('span', 'horn'); horn.innerHTML = lautsprecher; const worte = text.split(' ').map((x) => el('span', 'wort', x)); worte.forEach((x, i) => t.append(i ? ' ' : '', x));
    w.append(s, k0, p, horn, t); this.wurzel.append(w);
    const b = w.offsetWidth; const n = Math.round(b / 15); let bild = -1;
    // Schallkante: Zacken schlagen im Takt der gesprochenen Wörter aus
    const kante = (stark: number, takt: number) => { const z = wuerfel(takt * 77 + 5); const pt: string[] = ['0% 0%', '100% 0%'];
      for (let i = n; i >= 0; i--) { const huelle = Math.sin((i / n) * Math.PI) * 0.7 + 0.3; pt.push(`${((i / n) * 100).toFixed(2)}% calc(100% - ${(i % 2 ? 15 - z() * 15 * stark * huelle : 20 + z() * 8 * stark).toFixed(1)}px)`); }
      const u = `polygon(${pt.join(',')})`; s.style.clipPath = k0.style.clipPath = p.style.clipPath = u; };
    kante(0.3, 1); const ruhig = this.ruhig; const heb = (v: number) => { w.style.transform = `translateY(${((v - 1) * 115).toFixed(1)}%)`; };
    await this.bew.tween(ruhig ? 0.01 : 0.28, heb, K.raus);
    const dauer = Math.max(1.6, worte.length * 0.3);
    await this.bew.tween(dauer, (v) => { const k = Math.ceil(v * worte.length); worte.forEach((x, i) => x.classList.toggle('da', i < k)); const f = Math.floor(v * dauer * 9); if (f !== bild && !ruhig) { bild = f; kante(v < 0.97 ? 1 : 0.2, f + 2); } }, K.linear);
    await this.bew.warte(1.1 + worte.length * 0.05);
    void this.bew.tween(ruhig ? 0.01 : 0.25, (v) => heb(1 - v), K.rein).then(() => w.remove());
  }

  // ---- Große Druckstücke ----------------------------------------------
  /** Kapiteltafel, in drei Platten gedruckt. `waehrend` läuft, solange die Tafel alles verdeckt (Szene wechseln). */
  kapitel(jahr: string, titel: string, zeile = '', o: KapitelOptionen = {}): Promise<void> { return kapitelTafel(this, jahr, titel, zeile, { butter: this.welt?.druck.paletteJetzt !== PALETTEN.land, ...o }); }
  /** Zeitungsausschnitt/Radiomeldung/Urteil als Druckstück mit Quelle */
  dokument(o: DokumentAngaben): Promise<void> { return dokumentZeigen(this, o); }
  /** Kassenbon am rechten Rand; blockiert keine Eingabe */
  bon(kopf: string, posten: BonPosten[], fuss?: string): Promise<void> { return bonDrucken(this, kopf, posten, fuss); }

  tick(dt: number) {
    this.ringFolgen();
    if (this.angehalten) return;
    this.bew.tick(dt); for (const r of [...this.reden]) r.folgen(dt); this.bogenZeichnen();
  }
  /** Bleistiftkringel um das fokussierte Element */
  private ringZiel: Element | null = null; private ringMass = '';
  private ringFolgen() {
    const a = document.activeElement; const z = a && a !== document.body && this.wurzel.contains(a) && a.matches(':focus-visible') ? a : null;
    if (z !== this.ringZiel) { this.ringZiel = z; this.ringMass = ''; this.ring.classList.remove('an'); }
    if (!z) return;
    const r = z.getBoundingClientRect(), b = Math.round(r.width + 24), h = Math.round(r.height + 20); const m = `${b},${h}`;
    if (m !== this.ringMass) { this.ringMass = m; this.ring.setAttribute('width', String(b)); this.ring.setAttribute('height', String(h)); this.ring.firstElementChild!.setAttribute('d', kringel(b, h)); }
    this.ring.style.transform = `translate(${(r.left - 12).toFixed(1)}px,${(r.top - 10).toFixed(1)}px)`; this.ring.classList.add('an');
  }
}

/** Umriss des Sprechstreifens samt Zipfel, in px relativ zum um R vergrößerten Kasten */
function sprechForm(b: number, h: number, seite: 'unten' | 'links' | 'rechts', kx: number, ky: number, saat: number): string {
  const z = wuerfel(saat); const j = () => (z() - 0.5) * 3; const p: [number, number][] = [];
  const e = [[j(), j()], [b + j(), j()], [b + j(), h + j()], [j(), h + j()]] as [number, number][];
  p.push(e[0], [b * 0.4, j() * 0.5], e[1]);
  const spitze = (wx: number, wy: number): [number, number] => { const dx = kx - wx, dy = ky - wy, l = Math.hypot(dx, dy) || 1, k = Math.min(38, Math.max(14, l - 8)); return [wx + (dx / l) * k, wy + (dy / l) * k]; };
  if (seite === 'rechts') { const m = klemm(ky, 22, Math.max(22, h - 18)); const s = spitze(b, m); p.push([b, m - 11], s, [b, m + 9]); }
  p.push(e[2]);
  if (seite === 'unten') { const m = klemm(kx, 30, b - 30); const s = spitze(m, h); p.push([m + 12, h], s, [m - 11, h]); }
  p.push(e[3]);
  if (seite === 'links') { const m = klemm(ky, 22, Math.max(22, h - 18)); const s = spitze(0, m); p.push([0, m + 9], s, [0, m - 11]); }
  return `polygon(${p.map(([x, y]) => `${(x + R).toFixed(1)}px ${(y + R).toFixed(1)}px`).join(',')})`;
}
