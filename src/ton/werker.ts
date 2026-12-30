/** Rechnet Klänge abseits des Bildes. Nimmt immer den dringendsten Auftrag zuerst. */
import { rendern, type Auftrag } from './rendern';
const reihe: { id: number; rang: number; auftrag: Auftrag }[] = [];
let laeuft = false;
const ab = self as unknown as { onmessage: ((e: MessageEvent) => void) | null; postMessage(d: unknown, t: Transferable[]): void };
const weiter = () => {
  if (!reihe.length) { laeuft = false; return; }
  let j = 0; for (let i = 1; i < reihe.length; i++) if (reihe[i].rang < reihe[j].rang) j = i;
  const [{ id, auftrag }] = reihe.splice(j, 1);
  try { const e = rendern(auftrag); ab.postMessage({ id, e }, e.kanaele.map((k) => k.buffer as ArrayBuffer)); } catch (f) { ab.postMessage({ id, fehler: String(f) }, []); }
  setTimeout(weiter, 0);
};
ab.onmessage = (m) => { reihe.push(m.data); if (!laeuft) { laeuft = true; setTimeout(weiter, 0); } };
