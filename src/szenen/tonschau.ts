import { AmbientLight, Color, DirectionalLight, Mesh, PerspectiveCamera, PlaneGeometry } from 'three';
import { Szene } from '../kern/szene';
import { tinte } from '../kern/farben';
import { tintenMaterial } from '../kern/material';
import type { Klang, Stueck, Umgebung } from '../ton/ton';

const KLAENGE: Klang[] = ['klick', 'papier', 'reissen', 'stempel', 'kasse', 'rolladenAuf', 'rolladenZu', 'horn', 'mikro', 'greifen', 'ablegen', 'einrasten', 'passtNicht', 'muenze', 'ladenglocke', 'draht', 'waage', 'schritt', 'linie', 'stift', 'feuerzeug', 'streichen', 'wuerfelbecher'];
const UMGEBUNGEN: Umgebung[] = ['stille', 'kai', 'see', 'sturm', 'unterdeck', 'laden', 'kueche', 'salon'];
const STUECKE: Stueck[] = ['keins', 'titel', 'alleinunterhalter', 'karte', 'vater', 'abschied', 'abendbrot'];
const STIMMEN = ['vater', 'kaethe', 'erwin', 'thode', 'rohwer', 'gerda', 'wiebke', 'gast_1', 'gast_2', 'gast_3'];

/** Werkbank zum Probehören: ?szene=tonschau */
export default class Tonschau extends Szene {
  kamera = new PerspectiveCamera(40, 1, 0.1, 50);
  private tafel?: HTMLElement;
  async bauen() {
    this.kamera.position.z = 5;
    this.szene.add(new AmbientLight(new Color(1, 0, 0), 2), new DirectionalLight(new Color(1, 0, 0), 1), new Mesh(new PlaneGeometry(40, 40), tintenMaterial({ farbe: tinte(0), schatten: 0 })));
    const ton = this.welt.ton, e = this.welt.stand.d.einstellungen;
    const w = document.createElement('div'); this.tafel = w;
    w.style.cssText = 'position:absolute;inset:0;overflow:auto;padding:28px 36px;font:16px var(--text);color:var(--petrol);user-select:text';
    const zeile = (titel: string, ...inhalt: HTMLElement[]) => {
      const s = document.createElement('section'), h = document.createElement('h2'); h.textContent = titel; h.style.cssText = 'font:400 20px var(--titel);margin:16px 0 8px';
      const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center'; d.append(...inhalt); s.append(h, d); w.append(s);
    };
    const knopf = (t: string, f: () => void) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:15px var(--amt);padding:7px 11px;border:1.5px solid var(--petrol);background:var(--papier);color:var(--petrol);cursor:pointer'; b.onclick = () => { ton.start(); f(); }; return b; };
    /** eine Auswahl, der gewählte Knopf ist gedruckt */
    const wahl = <T extends string>(l: T[], f: (x: T) => void) => { const k = l.map((x) => knopf(x, () => { f(x); k.forEach((b) => { const an = b.textContent === x; b.style.background = an ? 'var(--petrol)' : 'var(--papier)'; b.style.color = an ? 'var(--papier)' : 'var(--petrol)'; }); })); return k; };
    const regler = (name: string, wert: number, min: number, max: number, schritt: number, f: (v: number) => void) => { const l = document.createElement('label'), i = document.createElement('input'), z = document.createElement('span'); i.type = 'range'; i.min = `${min}`; i.max = `${max}`; i.step = `${schritt}`; i.value = `${wert}`; z.textContent = `${wert}`; i.oninput = () => { z.textContent = i.value; f(+i.value); }; l.style.cssText = 'display:flex;gap:8px;align-items:center;margin-right:18px'; l.append(name, i, z); return l; };

    let hoehe = 1, seite = 0, pause = false;
    const p = knopf('Pause', () => { pause = !pause; ton.pause(pause); p.textContent = pause ? 'Weiter' : 'Pause'; });
    zeile('Pult', regler('Ton', e.ton, 0, 1, 0.05, (v) => (e.ton = v)), regler('Musik', e.musik, 0, 1, 0.05, (v) => (e.musik = v)), p);
    zeile('Umgebung', ...wahl(UMGEBUNGEN, (u) => ton.umgebung(u)));
    zeile('Musik (unter Deck gedämpft, im Salon offen)', ...wahl(STUECKE, (s) => ton.musik(s)));
    zeile('Klänge', ...KLAENGE.map((k) => knopf(k, () => ton.spiel(k, { tonhoehe: hoehe, seite }))), regler('Tonhöhe', 1, 0.5, 2, 0.05, (v) => (hoehe = v)), regler('Seite', 0, -1, 1, 0.1, (v) => (seite = v)));
    zeile('Stimmen', ...STIMMEN.map((s) => knopf(s, () => { let n = 0; const f = () => { ton.silbe(s); if (++n < 9) void this.bew.warte(0.13 + Math.random() * 0.07).then(f); }; f(); })), regler('Jahr', 1976, 1976, 1999, 1, (v) => ton.jahr(v)));
    const t = document.createElement('input'); t.value = 'Nummer zehn, zum Einkauf bitte!'; t.setAttribute('aria-label', 'Text der Durchsage'); t.style.cssText = 'font:16px var(--text);padding:7px 10px;width:420px;border:1.5px solid var(--petrol);background:var(--papier);color:var(--petrol)'; t.onkeydown = (x) => x.stopPropagation();
    const st = document.createElement('span'); zeile('Bordlautsprecher', t, knopf('Durchsage', () => { st.textContent = 'läuft'; void ton.durchsage(t.value).then(() => (st.textContent = 'zu Ende')); }), st);
    this.welt.ui.wurzel.append(w);
  }
  groesse(b: number, h: number) { this.kamera.aspect = b / h; this.kamera.updateProjectionMatrix(); }
  abbauen() { this.tafel?.remove(); super.abbauen(); }
}
