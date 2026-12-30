/** Klartext, wenn das Spiel nicht laufen kann. Kommt ohne WebGL, Schriften und die übrige Oberfläche aus. null nimmt sie weg. */
export function meldung(kopf: string | null, text = '', neuLaden = false) {
  document.getElementById('meldung')?.remove(); if (kopf === null) return;
  const d = document.createElement('div'); d.id = 'meldung'; d.setAttribute('role', 'alert');
  const h = document.createElement('h1'); h.textContent = kopf; const p = document.createElement('p'); p.textContent = text; d.append(h, p);
  if (neuLaden) { const k = document.createElement('button'); k.type = 'button'; k.textContent = 'Neu laden'; k.addEventListener('click', () => location.reload()); d.append(k); }
  document.body.append(d);
}
